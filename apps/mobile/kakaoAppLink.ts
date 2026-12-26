/**
 * 카카오 JS SDK 가 웹뷰에서 카카오톡을 띄우려고 이동하는 주소를 해석한다.
 * 웹뷰는 이런 주소를 직접 열지 못하므로 App 에서 가로채 앱 밖으로 넘긴다.
 * (카카오 하이브리드 앱 가이드: https://developers.kakao.com/docs/ko/javascript/hybrid)
 */

export interface AndroidIntent {
  /** 실행할 action (카카오톡 로그인). scheme 형식이면 null */
  action: string | null;
  /** scheme 형식 intent 를 앱 주소로 바꾼 값 (카카오톡 공유 등). action 형식이면 null */
  appUrl: string | null;
  /** 문자열 extra (S.키=값). browser_fallback_url 은 제외 */
  extras: Record<string, string>;
  /** 앱을 열 수 없을 때 웹뷰에서 열 주소 */
  fallbackUrl: string | null;
}

const INTENT_PREFIX = 'intent:';
const INTENT_MARKER = '#Intent;';
const STRING_EXTRA_PREFIX = 'S.';
const FALLBACK_URL_KEY = 'browser_fallback_url';

const safeDecode = (value: string) => {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
};

/**
 * Android intent 주소를 해석한다. (Android Intent.parseUri 의 URI_INTENT_SCHEME 형식)
 * @example
 * 'intent:#Intent;action=...;S.key=value;S.browser_fallback_url=...;end;'
 * 'intent://send?a=1#Intent;scheme=kakaolink;package=com.kakao.talk;end;'
 * @returns intent 주소가 아니면 null
 */
export const parseAndroidIntentUrl = (url: string): AndroidIntent | null => {
  if (!url.startsWith(INTENT_PREFIX)) return null;
  const markerIndex = url.indexOf(INTENT_MARKER);
  if (markerIndex < 0) return null;

  // 'intent://send?a=1' → '//send?a=1', 'intent:' → ''
  const data = url.slice(INTENT_PREFIX.length, markerIndex);
  const params = url.slice(markerIndex + INTENT_MARKER.length).split(';');

  let action: string | null = null;
  let scheme: string | null = null;
  let fallbackUrl: string | null = null;
  const extras: Record<string, string> = {};

  params.forEach(param => {
    const separator = param.indexOf('=');
    if (separator < 0) return;
    const key = param.slice(0, separator);
    const value = param.slice(separator + 1);

    if (key === 'action') action = value;
    else if (key === 'scheme') scheme = value;
    else if (key.startsWith(STRING_EXTRA_PREFIX)) {
      const name = key.slice(STRING_EXTRA_PREFIX.length);
      if (name === FALLBACK_URL_KEY) fallbackUrl = safeDecode(value);
      else extras[name] = safeDecode(value);
    }
  });

  const appUrl = scheme && data.startsWith('//') ? `${scheme}:${data}` : null;
  return { action: appUrl ? null : action, appUrl, extras, fallbackUrl };
};

const KAKAO_UNIVERSAL_LINK_PREFIX = 'https://talk-apps.kakao.com/scheme/';
const WEB_URL_SEPARATOR = '&web=';

/**
 * 카카오 유니버설 링크를 해석한다. (iOS 카카오톡 로그인)
 * 웹뷰 안에서는 유니버설 링크가 앱을 열지 않고 페이지로 열리므로, 앱 주소와 웹 주소를 직접 꺼낸다.
 * @example 'https://talk-apps.kakao.com/scheme/{인코딩된 kakaotalk://...}&web={인코딩된 웹 주소}'
 * @returns 카카오 유니버설 링크가 아니면 null
 */
export const parseKakaoUniversalLink = (
  url: string,
): { appUrl: string; webUrl: string | null } | null => {
  if (!url.startsWith(KAKAO_UNIVERSAL_LINK_PREFIX)) return null;
  const rest = url.slice(KAKAO_UNIVERSAL_LINK_PREFIX.length);
  const separator = rest.indexOf(WEB_URL_SEPARATOR);
  const encodedAppUrl = separator < 0 ? rest : rest.slice(0, separator);
  const encodedWebUrl =
    separator < 0 ? null : rest.slice(separator + WEB_URL_SEPARATOR.length);

  return {
    appUrl: safeDecode(encodedAppUrl),
    webUrl: encodedWebUrl ? safeDecode(encodedWebUrl) : null,
  };
};
