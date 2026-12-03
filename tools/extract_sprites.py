#!/usr/bin/env python3
"""
Sprite extraction tool: cuts individual sprites from the heroes_2.jpg sheet rows
(stored as pre-sliced rows in assets/slices/) with true transparency via color-keying.
Outputs cropped PNGs to assets/sprites_extracted/ and a manifest JSON.
"""
from PIL import Image
import os, json
from collections import deque, Counter

SHEET_PATH = r'C:\AI\FPS\assets\heroes_2.jpg'
SLICES_DIR = r'C:\AI\FPS\assets\slices'
OUTPUT_DIR = r'C:\AI\FPS\assets\sprites_extracted'
MANIFEST_PATH = r'C:\AI\FPS\assets\sprites_extracted/manifest.json'
BG_THRESHOLD = 30          # color-key tolerance for near-white background
MIN_COMPONENT_PIXELS = 300 # drop tiny label/artifact components
PADDING = 6                # transparent padding around each sprite

os.makedirs(OUTPUT_DIR, exist_ok=True)


def remove_background(img):
    """Convert RGB->RGBA, color-key near-white background to transparent."""
    rgba = img.convert('RGBA')
    pixels = rgba.load()
    w, h = rgba.size

    # Most common color = background
    cnt = Counter()
    for y in range(h):
        for x in range(w):
            r, g, b, a = pixels[x, y]
            cnt[(r, g, b)] += 1
    bg_color = cnt.most_common(1)[0][0]

    out = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    for y in range(h):
        for x in range(w):
            r, g, b, a = pixels[x, y]
            if (abs(r - bg_color[0]) < BG_THRESHOLD and
                abs(g - bg_color[1]) < BG_THRESHOLD and
                abs(b - bg_color[2]) < BG_THRESHOLD):
                out.putpixel((x, y), (0, 0, 0, 0))
            else:
                out.putpixel((x, y), (r, g, b, 255))
    return out


def find_components(img):
    """BFS connected components of opaque pixels. Returns list of bounding boxes."""
    rgba = img.convert('RGBA')
    pixels = rgba.load()
    w, h = rgba.size
    visited = [[False] * w for _ in range(h)]
    comps = []

    for y in range(h):
        for x in range(w):
            r, g, b, a = pixels[x, y]
            if a > 0 and not visited[y][x]:
                queue = deque([(x, y)])
                visited[y][x] = True
                pts = []
                while queue:
                    cx, cy = queue.popleft()
                    pts.append((cx, cy))
                    for dx, dy in ((-1, 0), (1, 0), (0, -1), (0, 1)):
                        nx, ny = cx + dx, cy + dy
                        if 0 <= nx < w and 0 <= ny < h and not visited[ny][nx]:
                            nr, ng, nb, na = pixels[nx, ny]
                            if na > 0:
                                visited[ny][nx] = True
                                queue.append((nx, ny))
                if len(pts) >= MIN_COMPONENT_PIXELS:
                    xs = [p[0] for p in pts]; ys = [p[1] for p in pts]
                    comps.append({
                        'x': min(xs), 'y': min(ys),
                        'w': max(xs) - min(xs) + 1,
                        'h': max(ys) - min(ys) + 1,
                        'pixels': len(pts),
                    })
    return comps


def extract_sprite(row_img, comp, name):
    """Crop sprite from row with padding, ensure transparency."""
    x0 = max(0, comp['x'] - PADDING)
    y0 = max(0, comp['y'] - PADDING)
    x1 = min(row_img.width, comp['x'] + comp['w'] + PADDING)
    y1 = min(row_img.height, comp['y'] + comp['h'] + PADDING)

    crop = row_img.crop((x0, y0, x1, y1))
    # Trim transparent borders
    rgba = crop.convert('RGBA')
    pixels = rgba.load()
    w, h = rgba.size

    # Find bounding box of opaque pixels
    min_x, min_y = w, h
    max_x, max_y = 0, 0
    for y in range(h):
        for x in range(w):
            r, g, b, a = pixels[x, y]
            if a > 0:
                min_x = min(min_x, x); min_y = min(min_y, y)
                max_x = max(max_x, x); max_y = max(max_y, y)

    if max_x > min_x and max_y > min_y:
        trimmed = rgba.crop((min_x, min_y, max_x + 1, max_y + 1))
    else:
        trimmed = rgba

    # Add PADDING transparent border around
    padded = Image.new('RGBA', (trimmed.width + PADDING * 2, trimmed.height + PADDING * 2), (0, 0, 0, 0))
    padded.paste(trimmed, (PADDING, PADDING))
    return padded


def process_row(char_name, row_index):
    """Process one row slice: extract sprites, save, return manifest entries."""
    row_path = os.path.join(SLICES_DIR, f'{char_name}_row{row_index}.png')
    if not os.path.exists(row_path):
        print(f"  SKIP: {row_path} not found")
        return []

    row = Image.open(row_path).convert('RGB')
    print(f"  Processing {char_name}_row{row_index}: {row.width}x{row.height}")

    # Remove background
    transparent = remove_background(row)

    # Find components
    comps = find_components(transparent)
    print(f"    Found {len(comps)} components (>= {MIN_COMPONENT_PIXELS} px)")

    entries = []
    for i, c in enumerate(comps):
        sprite_name = f'{char_name}_row{row_index}_sprite{i+1}'
        sprite_img = extract_sprite(transparent, c, sprite_name)

        # Save
        out_path = os.path.join(OUTPUT_DIR, f'{sprite_name}.png')
        sprite_img.save(out_path)

        # Pivot: bottom center of the sprite (feet position)
        # The sprite's bottom edge is the ground contact point
        pivot_x = sprite_img.width // 2
        pivot_y = sprite_img.height - 2  # slightly above bottom for feet

        entries.append({
            'name': sprite_name,
            'file': f'sprites_extracted/{sprite_name}.png',
            'row': row_index,
            'component_index': i + 1,
            'size': [sprite_img.width, sprite_img.height],
            'pivot': [pivot_x, pivot_y],
            'source_row': f'{char_name}_row{row_index}.png',
            'source_bounds': [c['x'], c['y'], c['w'], c['h']],
        })
        print(f"    {sprite_name}: {sprite_img.width}x{sprite_img.height} pivot=({pivot_x},{pivot_y})")

    return entries


def main():
    manifest = {'sprites': []}

    # Process Marewik rows (starting with Maverick as requested)
    for char_name in ['marewik']:
        for row_index in range(1, 6):
            entries = process_row(char_name, row_index)
            manifest['sprites'].extend(entries)

    # Save manifest
    with open(MANIFEST_PATH, 'w') as f:
        json.dump(manifest, f, indent=2)

    print(f"\n=== Extraction complete ===")
    print(f"Total sprites extracted: {len(manifest['sprites'])}")
    print(f"Manifest saved to: {MANIFEST_PATH}")
    print(f"Output directory: {OUTPUT_DIR}")


if __name__ == '__main__':
    main()
