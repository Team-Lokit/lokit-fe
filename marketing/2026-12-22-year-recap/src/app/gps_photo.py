"""업로드 장면용: 사진에 촬영 위치(GPS)와 날짜를 EXIF로 넣는다. 앱은 이 EXIF로 위치를 자동으로 불러온다.

    python3 gps_photo.py photos/s1-namsan-blossom.jpg 37.54217 126.98375 "2026:04:05 14:20:00" upload/namsan.jpg
"""
import os
import sys

from PIL import Image
from PIL.TiffImagePlugin import IFDRational


def dms(v):
    d = int(v)
    m = int((v - d) * 60)
    s = round(((v - d) * 60 - m) * 60 * 100)
    return (IFDRational(d, 1), IFDRational(m, 1), IFDRational(s, 100))


src, lat, lng, taken, out = sys.argv[1], float(sys.argv[2]), float(sys.argv[3]), sys.argv[4], sys.argv[5]
ex = Image.Exif()
ex[0x8825] = {1: 'N', 2: dms(lat), 3: 'E', 4: dms(lng)}  # GPS
ex[0x0132] = taken
ex.get_ifd(0x8769)[0x9003] = taken  # 찍은 날짜
os.makedirs(os.path.dirname(out) or '.', exist_ok=True)
Image.open(src).convert('RGB').save(out, exif=ex, quality=92)
print(out)
