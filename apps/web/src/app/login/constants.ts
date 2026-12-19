import { ROUTES } from '@/constants/routes';

export const PAGE_TITLE = '로그인 페이지';

/** 앱 안에서 로그인 화면으로 이동했는지 표시하는 쿼리 (뒤로가기 시 back 여부 판단용) */
export const LOGIN_FROM_PARAM = 'from';
export const LOGIN_FROM_APP = 'app';
export const LOGIN_FROM_APP_PATH = `${ROUTES.LOGIN}?${LOGIN_FROM_PARAM}=${LOGIN_FROM_APP}`;
export const SERVICE_TERMS_URL =
  'https://wiry-packet-961.notion.site/LOKIT-34aa07715341808e8ca6c91b339f7637';
export const PRIVACY_POLICY_URL =
  'https://wiry-packet-961.notion.site/LOKIT-34aa0771534180fb8534de49503566c9?pvs=74';
