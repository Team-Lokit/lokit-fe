import { useCallback, useEffect, useRef } from 'react';
import { Alert, Linking, Platform, StatusBar, StyleSheet, View } from 'react-native';
import {
  SafeAreaProvider,
  SafeAreaView,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';
import WebView from 'react-native-webview';
import BootSplash from 'react-native-bootsplash';
import { buildBridgeInjection } from './bridge/injection';
import useBridgeHandler from './bridge/useBridgeHandler';
import useAppLifecycleTracking from './useAppLifecycleTracking';
import useDeepLinkHandling from './useDeepLinkHandling';
import useKeyboardSafeArea from './useKeyboardSafeArea';
import usePushNotificationHandling from './usePushNotificationHandling';
import { isDevUrl } from '@repo/webview-bridge';
import { parseAndroidIntentUrl, parseKakaoUniversalLink } from './kakaoAppLink';

/** 개발 환경에서 디버깅 콘솔 추가 */
const erudaScript = `
    (function () {
      var script = document.createElement('script');
      script.src = '//cdn.jsdelivr.net/npm/eruda';
      document.body.appendChild(script);
      script.onload = function () { 
        eruda.init(); 
      }
    })();
    true;
  `;

// 스플래시가 WebView 첫 페인트를 가려주도록, 마운트 즉시가 아니라
// WebView 로드 완료(or 실패) 시점까지 유지한다. 응답이 아예 없을 경우를
// 대비해 최대 대기 시간 이후엔 강제로 내린다.
const SPLASH_FALLBACK_TIMEOUT_MS = 6000;

function App() {
  return (
    <SafeAreaProvider>
      {/* 상태바 배경색이 어두운 색이므로, 아이콘과 글자를 흰색으로 표시 */}
      <StatusBar barStyle="light-content" />
      <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
        <AppContent />
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

function AppContent() {
  const defaultUrl = getWebAppUrl();
  const webViewRef = useRef<WebView>(null);
  const { onWebViewLoad } = useAppLifecycleTracking(webViewRef);
  const { initialUrl } = useDeepLinkHandling(webViewRef);
  const { initialPushUrl } = usePushNotificationHandling(webViewRef, defaultUrl);
  const onBridgeMessage = useBridgeHandler(webViewRef);
  const splashHiddenRef = useRef(false);
  const insets = useSafeAreaInsets();
  const webSafeAreaInsets = { top: 0, bottom: insets.bottom, left: 0, right: 0 };
  const { keyboardPadding } = useKeyboardSafeArea(webViewRef, insets.bottom);

  const hideSplash = useCallback(() => {
    if (splashHiddenRef.current) return;
    splashHiddenRef.current = true;
    BootSplash.hide({ fade: true });
  }, []);

  useEffect(() => {
    const fallback = setTimeout(hideSplash, SPLASH_FALLBACK_TIMEOUT_MS);
    return () => clearTimeout(fallback);
  }, [hideSplash]);

  const handleWebViewLoad = () => {
    onWebViewLoad();
    hideSplash();
  };

  const alertKakaoTalkRequired = () =>
    Alert.alert('카카오톡 필요', '카카오톡이 설치되어 있지 않습니다.');

  /** 앱을 열지 못하면 fallback 주소를 웹뷰에서 연다. (카카오톡 미설치 → 카카오계정 로그인) */
  const openAppOrFallback = (open: Promise<unknown>, fallbackUrl: string | null) => {
    open.catch(e => {
      console.log('[onShouldStartLoadWithRequest] cannot open app', e);
      if (!fallbackUrl) {
        alertKakaoTalkRequired();
        return;
      }
      webViewRef.current?.injectJavaScript(
        `window.location.href = ${JSON.stringify(fallbackUrl)}; true;`,
      );
    });
  };

  const onShouldStartLoadWithRequest = (request: {
    url: string;
    isTopFrame?: boolean;
  }) => {
    const { url, isTopFrame } = request;
    // iframe 로드(예: SDK가 만드는 about:blank)는 웹뷰 내부에서 처리
    if (isTopFrame === false) {
      return true;
    }

    // iOS 카카오톡 로그인: 웹뷰 안에서는 유니버설 링크가 앱을 열지 않으므로 카카오톡 주소를 직접 연다
    const kakaoUniversalLink =
      Platform.OS === 'ios' ? parseKakaoUniversalLink(url) : null;
    if (kakaoUniversalLink) {
      const { appUrl, webUrl } = kakaoUniversalLink;
      openAppOrFallback(
        Linking.canOpenURL(appUrl).then(supported =>
          supported
            ? Linking.openURL(appUrl)
            : Promise.reject(new Error('KakaoTalk not installed')),
        ),
        webUrl,
      );
      return false;
    }

    if (/^(https?|about|data|blob|javascript):/i.test(url)) {
      return true;
    }

    // Android: 웹뷰는 intent 주소를 열지 못하므로 해석해서 직접 실행한다 (카카오톡 로그인·공유)
    const intent = Platform.OS === 'android' ? parseAndroidIntentUrl(url) : null;
    if (intent) {
      const { action, appUrl, extras, fallbackUrl } = intent;
      const open = appUrl
        ? Linking.openURL(appUrl)
        : action
        ? Linking.sendIntent(
            action,
            Object.entries(extras).map(([key, value]) => ({ key, value })),
          )
        : Promise.reject(new Error(`Unsupported intent: ${url}`));
      openAppOrFallback(open, fallbackUrl);
      return false;
    }

    Linking.canOpenURL(url)
      .then(supported => {
        if (supported) {
          return Linking.openURL(url);
        }
        // 카카오톡 링크는 위에서 따로 처리하므로, 여기는 그 밖의 앱 링크
        Alert.alert(
          '앱을 열 수 없음',
          '이 링크를 열 수 있는 앱이 설치되어 있지 않습니다.',
        );
      })
      .catch(e => console.log('[onShouldStartLoadWithRequest] cannot open', url, e));
    return false;
  };

  // Linking / 초기 알림이 resolve되기 전에는 WebView를 띄우지 않음(스플래시가 가려줌).
  // 콜드 스타트 딥링크는 buildBridgeInjection에서 페이지 로드 전 주입돼야 정확하다.
  if (initialUrl === null || initialPushUrl === null) {
    return <View style={styles.content} />;
  }

  const webUrl = initialUrl ?? initialPushUrl ?? defaultUrl;
  const isDev = isDevUrl(webUrl);

  return (
    <View style={[styles.content, { paddingBottom: keyboardPadding }]}>
      <WebView
        ref={webViewRef}
        source={{ uri: webUrl }}
        style={styles.webView}
        // 문서 전체 바운스를 끈다. 켜두면 헤더·하단 영역까지 화면 전체가 끌려 내려간다.
        // 안쪽 스크롤 영역(overflow-y: auto, 예: 댓글 목록)은 그대로 바운스된다. (iOS 전용 옵션)
        bounces={false}
        // Android 전용 옵션이며 기본값이 false라, 켜주지 않으면 WebView 내 navigator.geolocation이 동작하지 않음
        geolocationEnabled
        // iOS 16.4+에서 기본값이 false라, 켜주지 않으면 Safari 개발자 도구(Develop 메뉴)에 WebView가 안 뜬다
        webviewDebuggingEnabled={__DEV__}
        injectedJavaScriptBeforeContentLoaded={buildBridgeInjection(
          initialUrl,
          webSafeAreaInsets,
        )}
        onLoad={handleWebViewLoad}
        onMessage={onBridgeMessage}
        // 모든 주소를 onShouldStartLoadWithRequest 에서 판단한다.
        // 기본값(http/https만)이면 intent: 같은 주소는 핸들러를 거치지 않고 라이브러리가 바로 Linking 으로 열려다
        // 실패한다. (Android 카카오톡 로그인 intent 가 "Can't open url" 경고와 함께 막힘)
        originWhitelist={['*']}
        onShouldStartLoadWithRequest={onShouldStartLoadWithRequest}
        // dvh 단위가 모바일 웹뷰에서 제대로 작동하지 않는 문제를 해결
        injectedJavaScript={`
          (function() {
            var s = document.createElement('style');
            s.textContent = 'html, body, #__next { height: 100vh !important; min-height: 100vh !important; }';
            document.head.appendChild(s);
            document.querySelectorAll('[style]').forEach(function(el) {
              var st = el.getAttribute('style');
              if (st && st.indexOf('dvh') > -1) {
                el.setAttribute('style', st.replace(/\\d+dvh/g, function(m) { return m.replace('dvh', 'vh'); }));
              }
            });
            document.querySelectorAll('style').forEach(function(el) {
              if (el.textContent.indexOf('dvh') > -1) {
                el.textContent = el.textContent.replace(/\\d+dvh/g, function(m) { return m.replace('dvh', 'vh'); });
              }
            });
          })();
          true;
          ${isDev ? erudaScript : ''}
        `}
        onError={e => {
          console.log('WebView error', e.nativeEvent);
          hideSplash();
        }}
        onHttpError={e => {
          console.log('WebView http error', e.nativeEvent);
          hideSplash();
        }}
      />
    </View>
  );
}

function getWebAppUrl() {
  if (!__DEV__) {
    return 'https://lokit.co.kr';
  }

  return (
    Platform.select({
      ios: 'https://local.lokit.co.kr:3000/',
      android: 'https://local.lokit.co.kr:3000',
      default: 'https://develop.lokit.co.kr',
    }) ?? 'https://develop.lokit.co.kr'
  );
}

/** 앱 배경색. 상태바 뒤, WebView 배경(화면을 당겼을 때 드러나는 영역 포함)에 같은 색을 쓴다. */
const APP_BACKGROUND_COLOR = '#000000';

const styles = StyleSheet.create({
  container: {
    flex: 1,
    // 상태바 뒤 배경색
    backgroundColor: APP_BACKGROUND_COLOR,
  },
  content: {
    flex: 1,
    backgroundColor: APP_BACKGROUND_COLOR,
  },
  webView: {
    flex: 1,
    // 웹이 그려지기 전이나 화면을 당겼을 때 WebView 기본 배경(흰색)이 보이지 않도록 한다
    backgroundColor: APP_BACKGROUND_COLOR,
  },
});

export default App;
