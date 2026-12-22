/**
 * @format
 */
import { BRIDGE_MESSAGE_TYPES } from '@repo/webview-bridge';
import { launchImageLibrary } from 'react-native-image-picker';
import { handlePickImage } from '../bridge/handlers/handlePickImage';
import { extractExifFromAsset } from '../bridge/handlers/extractExifFromAsset';
import { resizeToJpegDataUrl } from '../bridge/handlers/resizeToJpegDataUrl';
import { sendResponse } from '../bridge/sendResponse';

// @repo/webview-bridge가 transitively 끌어오는 exifreader(ESM src)는 jest가 변환하지
// 못하므로 목킹한다. (Metro 번들에서는 정상 동작, extractExifFromAsset도 목킹되어 미사용)
jest.mock('exifreader/src/exif-reader.js', () => ({ load: jest.fn() }));
jest.mock('react-native-image-picker', () => ({
  launchImageLibrary: jest.fn(),
  launchCamera: jest.fn(),
}));
jest.mock('../bridge/sendResponse', () => ({ sendResponse: jest.fn() }));
jest.mock('../bridge/handlers/extractExifFromAsset', () => ({
  extractExifFromAsset: jest.fn(),
}));
jest.mock('../bridge/handlers/resizeToJpegDataUrl', () => ({
  resizeToJpegDataUrl: jest.fn(),
}));

const mockLaunchLibrary = launchImageLibrary as jest.Mock;
const mockExtractExif = extractExifFromAsset as jest.Mock;
const mockResize = resizeToJpegDataUrl as jest.Mock;
const mockSendResponse = sendResponse as jest.Mock;

const GYEONGJU = { latitude: 35.8562, longitude: 129.2247 };
const TAKEN_AT = '2026-07-04T23:22:50+09:00';
const NO_EXIF = { location: null, takenAt: null };
const RESIZED = { dataUrl: 'data:image/jpeg;base64,ZZZ', width: 50, height: 40 };

const webViewRef = { current: null } as never;
const baseRequest = {
  type: BRIDGE_MESSAGE_TYPES.PICK_IMAGE,
  requestId: 'req-1',
  options: { source: 'library' },
} as never;

// 원본(리사이즈 안 함). HEIC일 수도 있다.
// includeExtra를 쓰지 않으므로 timestamp는 오지 않는다 → 촬영일은 EXIF에서 뽑는다.
const pickedAsset = {
  type: 'image/heic',
  fileName: 'photo.heic',
  uri: 'file:///original.heic',
  base64: 'AAAA',
  width: 4000,
  height: 3000,
};

const getSentResponse = () => mockSendResponse.mock.calls.at(-1)?.[1];

describe('handlePickImage', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockLaunchLibrary.mockResolvedValue({ assets: [pickedAsset] });
    mockResize.mockResolvedValue(RESIZED);
    mockExtractExif.mockResolvedValue(NO_EXIF);
  });

  it('원본에서 추출한 GPS를 PickedAsset.location으로 전달한다', async () => {
    mockExtractExif.mockResolvedValue({ location: GYEONGJU, takenAt: null });

    await handlePickImage(webViewRef, baseRequest);

    const response = getSentResponse();
    expect(response.status).toBe('success');
    expect(response.assets[0].location).toEqual(GYEONGJU);
  });

  it('원본에 GPS가 없으면 location은 undefined', async () => {
    mockExtractExif.mockResolvedValue(NO_EXIF);

    await handlePickImage(webViewRef, baseRequest);

    expect(getSentResponse().assets[0].location).toBeUndefined();
  });

  it('전송 이미지는 축소된 JPEG data URL이고, 원본 EXIF의 촬영일(takenAt)을 함께 싣는다', async () => {
    mockExtractExif.mockResolvedValue({ location: null, takenAt: TAKEN_AT });

    await handlePickImage(webViewRef, baseRequest);

    const asset = getSentResponse().assets[0];
    expect(asset.uri).toBe(RESIZED.dataUrl);
    expect(asset.type).toBe('image/jpeg');
    expect(asset.width).toBe(RESIZED.width);
    expect(asset.takenAt).toBe(TAKEN_AT);
  });

  it('갤러리는 사진 권한을 요구하는 includeExtra 없이 연다 (사진 권한이 없어도 열리도록)', async () => {
    await handlePickImage(webViewRef, baseRequest);

    expect(mockLaunchLibrary).toHaveBeenCalledTimes(1);
    expect(mockLaunchLibrary.mock.calls[0][0].includeExtra).toBeFalsy();
  });

  it('EXIF에 촬영일이 없으면 takenAt은 undefined', async () => {
    await handlePickImage(webViewRef, baseRequest);

    expect(getSentResponse().assets[0].takenAt).toBeUndefined();
  });

  it('피커가 권한 에러를 주면 errorCode를 그대로 웹에 넘긴다', async () => {
    mockLaunchLibrary.mockResolvedValue({ errorCode: 'permission' });

    await handlePickImage(webViewRef, baseRequest);

    const response = getSentResponse();
    expect(response.status).toBe('error');
    expect(response.errorCode).toBe('permission');
    // 구버전 웹 호환: error에도 코드가 들어간다 (errorMessage가 없을 때)
    expect(response.error).toBe('permission');
  });

  it('그 밖의 에러는 errorMessage를 error로, errorCode는 그대로 넘긴다', async () => {
    mockLaunchLibrary.mockResolvedValue({ errorCode: 'others', errorMessage: 'boom' });

    await handlePickImage(webViewRef, baseRequest);

    const response = getSentResponse();
    expect(response.errorCode).toBe('others');
    expect(response.error).toBe('boom');
  });
});
