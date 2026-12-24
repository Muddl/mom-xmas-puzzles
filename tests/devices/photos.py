# Takes pretend photos of the code, the way another phone's camera would see it: further away, tilted, blurred, grainy and dim.
#   node tests/devices/codes.mjs | python3 tests/devices/photos.py photos
# Needs opencv-python-headless. The sums assume an iPhone's screen, and a camera like an iPhone's main one filming in 1080p.
import json, os, sys
import cv2
import numpy as np

SCREEN_CM, SCREEN_POINTS, CODE_POINTS = 6.46, 393, 330
FRAME, FRAME_PER_CM = 1920, 1.385  # how many dots wide a video frame is, and how wide a view it has for each cm away
random = np.random.default_rng(24)

def photo(rows, away, tilt, turn, blur, grain, light):
    code = 255 * (1 - np.array([[int(c) for c in row] for row in rows], np.uint8))
    size, edge = CODE_POINTS * 3, 100  # the screen shows 3 dots for each point
    code = cv2.copyMakeBorder(code, 4, 4, 4, 4, cv2.BORDER_CONSTANT, value=255)
    code = cv2.resize(code, (size, size), interpolation=cv2.INTER_NEAREST)
    screen = cv2.copyMakeBorder(code, edge, edge, edge, edge, cv2.BORDER_CONSTANT, value=235)
    screen = (screen * light + 18 * (1 - light) + 10).clip(0, 255).astype(np.uint8)
    size += 2 * edge
    half, t, u = size / 3 / SCREEN_POINTS * SCREEN_CM / 2, np.radians(tilt), np.radians(turn)
    lean = np.array([[1, 0, 0], [0, np.cos(t), -np.sin(t)], [0, np.sin(t), np.cos(t)]])
    spin = np.array([[np.cos(u), -np.sin(u), 0], [np.sin(u), np.cos(u), 0], [0, 0, 1]])
    corners = (lean @ spin @ (np.array([[-1, -1, 0], [1, -1, 0], [1, 1, 0], [-1, 1, 0]]) * half).T).T + [0, 0, away]
    lens, wide, finer = FRAME / FRAME_PER_CM, int(3 * half / away * FRAME / FRAME_PER_CM) + 20, 3
    seen = np.float32([[x / z * lens + wide / 2, y / z * lens + wide / 2] for x, y, z in corners])
    flat = np.float32([[0, 0], [size, 0], [size, size], [0, size]])
    view = cv2.warpPerspective(screen, cv2.getPerspectiveTransform(flat, seen * finer), (wide * finer, wide * finer), borderValue=60)
    view = cv2.resize(cv2.GaussianBlur(view, (0, 0), blur * finer), (wide, wide), interpolation=cv2.INTER_AREA)
    return (view + random.normal(0, grain, view.shape)).clip(0, 255).astype(np.uint8)

folder = sys.argv[1]
os.makedirs(folder, exist_ok=True)
for name, code in json.load(sys.stdin).items():
    for away in (15, 20, 25, 30):
        for n in range(4):
            view = photo(code["rows"], away, random.uniform(-25, 25), random.uniform(-15, 15), random.uniform(.6, 1.2), random.uniform(3, 9), random.uniform(.4, 1))
            cv2.imwrite(f"{folder}/{name}-{away}cm-{n}.png", view)
    with open(f"{folder}/{name}.txt", "w") as f:
        f.write(code["text"])
