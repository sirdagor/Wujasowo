#!/usr/bin/env python3
"""
Split large merged sprite components into individual sprites by finding vertical
transparent gaps within each large component.
"""
from PIL import Image
import os, json
from collections import deque

OUTPUT_DIR = r'C:\AI\FPS\assets\sprites_extracted'
MANIFEST_PATH = r'C:\AI\FPS\assets\sprites_extracted/manifest.json'
MIN_SPRITE_WIDTH = 25      # narrower than this is likely not a real sprite
VERTICAL_GAP_THRESHOLD = 3 # max opaque pixels in a column to be considered a gap
MIN_GAP_WIDTH = 4          # gap must be at least this wide to split

def load_manifest():
    with open(MANIFEST_PATH) as f:
        return json.load(f)

def save_manifest(manifest):
    with open(MANIFEST_PATH, 'w') as f:
        json.dump(manifest, f, indent=2)

def find_vertical_gaps(img, x0, y0, w, h):
    """Find columns within the bounding box that are mostly transparent.
    Returns list of (gap_start, gap_end) column ranges."""
    rgba = img.convert('RGBA')
    pixels = rgba.load()
    gaps = []
    in_gap = False
    gap_start = 0
    
    for x in range(x0, x0 + w):
        opaque_count = 0
        for y in range(y0, y0 + h):
            r, g, b, a = pixels[x, y]
            if a > 0:
                opaque_count += 1
        is_gap = opaque_count <= VERTICAL_GAP_THRESHOLD
        
        if is_gap and not in_gap:
            in_gap = True
            gap_start = x
        elif not is_gap and in_gap:
            in_gap = False
            if x - gap_start >= MIN_GAP_WIDTH:
                gaps.append((gap_start, x - 1))
    
    if in_gap and (x0 + w - gap_start) >= MIN_GAP_WIDTH:
        gaps.append((gap_start, x0 + w - 1))
    
    return gaps

def split_component(img, comp, min_width=MIN_SPRITE_WIDTH):
    """Split a large component into smaller sprites by finding vertical gaps."""
    x0, y0, w, h = comp['x'], comp['y'], comp['w'], comp['h']
    
    # If component is small enough, don't split
    if w < min_width * 3:
        return [comp]
    
    # Find vertical gaps
    gaps = find_vertical_gaps(img, x0, y0, w, h)
    
    if not gaps:
        return [comp]
    
    # Split at gaps
    sprites = []
    current_start = x0
    
    for gap_start, gap_end in gaps:
        # Create sprite from current_start to gap_start - 1
        sprite_w = gap_start - current_start
        if sprite_w >= min_width:
            sprites.append({
                'x': current_start, 'y': y0,
                'w': sprite_w, 'h': h,
                'pixels': comp['pixels'] // len(sprites) if sprites else comp['pixels'],
            })
        current_start = gap_end + 1
    
    # Last sprite
    sprite_w = (x0 + w) - current_start
    if sprite_w >= min_width:
        sprites.append({
            'x': current_start, 'y': y0,
            'w': sprite_w, 'h': h,
            'pixels': comp['pixels'],
        })
    
    return sprites if sprites else [comp]

def main():
    manifest = load_manifest()
    new_sprites = []
    
    for entry in manifest['sprites']:
        # Load the extracted sprite image
        sprite_path = os.path.join(OUTPUT_DIR, entry['file'].split('/')[-1])
        if not os.path.exists(sprite_path):
            print(f"  SKIP: {sprite_path} not found")
            new_sprites.append(entry)
            continue
        
        img = Image.open(sprite_path).convert('RGBA')
        w, h = img.size
        
        # If sprite is too wide, try to split it
        if w > MIN_SPRITE_WIDTH * 3:
            print(f"  Splitting {entry['name']}: {w}x{h}")
            
            # Get the source bounds from the manifest
            sb = entry.get('source_bounds', [0, 0, w, h])
            sx0, sy0, sw, sh = sb
            
            # Load the source row to find gaps
            row_name = entry['source_row']
            row_path = os.path.join(r'C:\AI\FPS\assets\slices', row_name)
            if os.path.exists(row_path):
                row = Image.open(row_path).convert('RGB')
                # Remove background to find gaps
                from collections import Counter
                rgba = row.convert('RGBA')
                pixels = rgba.load()
                rw, rh = rgba.size
                cnt = Counter()
                for y in range(rh):
                    for x in range(rw):
                        r_, g_, b_, a_ = pixels[x, y]
                        cnt[(r_, g_, b_)] += 1
                bg_color = cnt.most_common(1)[0][0]
                transparent = Image.new('RGBA', (rw, rh), (0, 0, 0, 0))
                for y in range(rh):
                    for x in range(rw):
                        r_, g_, b_, a_ = pixels[x, y]
                        if (abs(r_ - bg_color[0]) < 30 and
                            abs(g_ - bg_color[1]) < 30 and
                            abs(b_ - bg_color[2]) < 30):
                            transparent.putpixel((x, y), (0, 0, 0, 0))
                        else:
                            transparent.putpixel((x, y), (r_, g_, b_, 255))
                
                # Find gaps in the source bounds
                gaps = find_vertical_gaps(transparent, sx0, sy0, sw, sh)
                
                if gaps:
                    print(f"    Found {len(gaps)} gaps, splitting into {len(gaps)+1} sprites")
                    # Split the component
                    sprites = []
                    current_start = sx0
                    
                    for gap_start, gap_end in gaps:
                        sprite_w = gap_start - current_start
                        if sprite_w >= MIN_SPRITE_WIDTH:
                            sprites.append({
                                'x': current_start, 'y': sy0,
                                'w': sprite_w, 'h': sh,
                            })
                        current_start = gap_end + 1
                    
                    sprite_w = (sx0 + sw) - current_start
                    if sprite_w >= MIN_SPRITE_WIDTH:
                        sprites.append({
                            'x': current_start, 'y': sy0,
                            'w': sprite_w, 'h': sh,
                        })
                    
                    if len(sprites) > 1:
                        # Replace the entry with multiple entries
                        for i, s in enumerate(sprites):
                            # Crop the sprite from the source row
                            crop = transparent.crop((
                                max(0, s['x'] - 6),
                                max(0, s['y'] - 6),
                                min(rw, s['x'] + s['w'] + 6),
                                min(rh, s['y'] + s['h'] + 6),
                            ))
                            
                            # Trim transparent borders
                            crop_rgba = crop.convert('RGBA')
                            cp = crop_rgba.load()
                            cw, ch = crop_rgba.size
                            min_x, min_y = cw, ch
                            max_x, max_y = 0, 0
                            for y in range(ch):
                                for x in range(cw):
                                    r_, g_, b_, a_ = cp[x, y]
                                    if a_ > 0:
                                        min_x = min(min_x, x); min_y = min(min_y, y)
                                        max_x = max(max_x, x); max_y = max(max_y, y)
                            
                            if max_x > min_x and max_y > min_y:
                                trimmed = crop_rgba.crop((min_x, min_y, max_x + 1, max_y + 1))
                            else:
                                trimmed = crop_rgba
                            
                            # Add padding
                            padded = Image.new('RGBA', (trimmed.width + 12, trimmed.height + 12), (0, 0, 0, 0))
                            padded.paste(trimmed, (6, 6))
                            
                            # Save
                            new_name = f"{entry['name']}_part{i+1}"
                            new_path = os.path.join(OUTPUT_DIR, f'{new_name}.png')
                            padded.save(new_path)
                            
                            new_sprites.append({
                                'name': new_name,
                                'file': f'sprites_extracted/{new_name}.png',
                                'row': entry['row'],
                                'component_index': entry.get('component_index', 0),
                                'split_part': i + 1,
                                'size': [padded.width, padded.height],
                                'pivot': [padded.width // 2, padded.height - 2],
                                'source_row': entry['source_row'],
                                'source_bounds': [s['x'], s['y'], s['w'], s['h']],
                            })
                            print(f"    {new_name}: {padded.width}x{padded.height}")
                        continue
        
        new_sprites.append(entry)
    
    manifest['sprites'] = new_sprites
    save_manifest(manifest)
    print(f"\n=== Split complete ===")
    print(f"Total sprites in manifest: {len(manifest['sprites'])}")

if __name__ == '__main__':
    main()
