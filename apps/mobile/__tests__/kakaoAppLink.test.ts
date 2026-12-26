import { parseAndroidIntentUrl, parseKakaoUniversalLink } from '../kakaoAppLink';

describe('Android intent 주소 해석', () => {
  it('카카오톡 로그인 intent: action, 문자열 extra, fallback 주소를 꺼낸다', () => {
    const fallback =
      'https://kauth.kakao.com/oauth/authorize?client_id=abc&redirect_uri=x';
    const extraParams = JSON.stringify({ client_id: 'abc', is_popup: true });
    const url = [
      'intent:#Intent',
      'action=com.kakao.talk.intent.action.CAPRI_LOGGED_IN_ACTIVITY',
      'launchFlags=0x08880000',
      'S.com.kakao.sdk.talk.appKey=abc',
      `S.com.kakao.sdk.talk.extraparams=${encodeURIComponent(extraParams)}`,
      `S.com.kakao.sdk.talk.state=${encodeURIComponent(
        'https://local.lokit.co.kr:3000',
      )}`,
      `S.browser_fallback_url=${encodeURIComponent(fallback)}`,
      'end;',
    ].join(';');

    expect(parseAndroidIntentUrl(url)).toEqual({
      action: 'com.kakao.talk.intent.action.CAPRI_LOGGED_IN_ACTIVITY',
      appUrl: null,
      // Android Intent.parseUri 처럼 S. 값은 디코딩해서 넘긴다
      extras: {
        'com.kakao.sdk.talk.appKey': 'abc',
        'com.kakao.sdk.talk.extraparams': extraParams,
        'com.kakao.sdk.talk.state': 'https://local.lokit.co.kr:3000',
      },
      fallbackUrl: fallback,
    });
  });

  it('scheme 이 있는 intent (카카오톡 공유 등): 앱 주소로 바꾼다', () => {
    expect(
      parseAndroidIntentUrl(
        'intent://send?appkey=abc&template_id=1#Intent;scheme=kakaolink;package=com.kakao.talk;end;',
      ),
    ).toEqual({
      action: null,
      appUrl: 'kakaolink://send?appkey=abc&template_id=1',
      extras: {},
      fallbackUrl: null,
    });
  });

  it('intent 주소가 아니면 null', () => {
    expect(parseAndroidIntentUrl('https://lokit.co.kr')).toBeNull();
    expect(parseAndroidIntentUrl('kakaolink://send')).toBeNull();
  });
});

describe('카카오 유니버설 링크 해석 (iOS 카카오톡 로그인)', () => {
  it('카카오톡 앱 주소와 앱이 없을 때 열 웹 주소를 꺼낸다', () => {
    const appUrl =
      'kakaotalk://inappbrowser?url=' +
      encodeURIComponent('https://kauth.kakao.com/oauth/authorize?client_id=abc&ka=x');
    const webUrl = 'https://kauth.kakao.com/oauth/authorize?client_id=abc';
    const url = `https://talk-apps.kakao.com/scheme/${encodeURIComponent(
      appUrl,
    )}&web=${encodeURIComponent(webUrl)}`;

    expect(parseKakaoUniversalLink(url)).toEqual({ appUrl, webUrl });
  });

  it('카카오 유니버설 링크가 아니면 null', () => {
    expect(parseKakaoUniversalLink('https://kauth.kakao.com/oauth/authorize')).toBeNull();
  });
});
