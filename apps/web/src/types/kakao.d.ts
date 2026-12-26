interface KakaoShare {
  sendCustom(options: {
    templateId: string | number;
    templateArgs: Record<string, string | number>;
  }): void;
}

interface KakaoAuth {
  /**
   * 카카오 로그인 인가 요청
   * 모바일에서는 카카오톡을 실행해 로그인하고, 카카오톡이 없으면 카카오계정 로그인으로 진행한다.
   * 인가 코드는 redirectUri 로 전달된다.
   */
  authorize(options: {
    redirectUri: string;
    state?: string;
    throughTalk?: boolean;
  }): void;
}

interface Kakao {
  init(javascriptKey: string): void;
  isInitialized(): boolean;
  Auth: KakaoAuth;
  Share: KakaoShare;
}

declare global {
  interface Window {
    Kakao?: Kakao;
  }
}

export {};
