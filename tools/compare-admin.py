"""HGM 2026 sınır çizgilerine atlas yollarından olan uzaklığı ölçer.

Kullanım: python tools/compare-admin.py HGM_DIZINI rapor.json
Bağımlılıklar: numpy, pyproj, pyshp, shapely >= 2.
"""
import argparse
import json
import re
import unicodedata
from pathlib import Path

import numpy as np
import shapefile
import shapely
from pyproj import CRS, Transformer
from shapely import STRtree

ROOT = Path(__file__).resolve().parent.parent
THRESHOLDS = (250, 1000, 5000)
MAX_INTERVAL = 250


def variables(script):
    source = (ROOT / 'js/generated' / script).read_text()
    return {
        name: json.loads(value)
        for name, value in re.findall(r'^window\.(\w+) = (.*);$', source, re.MULTILINE)
    }


def path_parts(path):
    for coordinates in path.split('M')[1:]:
        ring = np.fromstring(coordinates[:-1].replace('L', ','), sep=',').reshape(-1, 2)
        yield np.vstack((ring, ring[0]))


def reference_layers(directory):
    paths = {
        unicodedata.normalize('NFC', path.stem): path
        for path in directory.rglob('*.shp')
    }
    projection = CRS.from_wkt(paths['İlçe_Sınırı'].with_suffix('.prj').read_text('cp1254'))
    layers = {}
    for name in ('Ülke_Sınırı', 'İl_Sınırı', 'İlçe_Sınırı'):
        path = paths[name]
        layer_projection = CRS.from_wkt(path.with_suffix('.prj').read_text('cp1254'))
        if layer_projection != projection:
            raise ValueError(f'Farklı projeksiyon: {name}')
        portions = []
        with shapefile.Reader(str(path), encoding='utf-8') as reader:
            for line in reader.iterShapes():
                offsets = [*line.parts, len(line.points)]
                for start, end in zip(offsets, offsets[1:]):
                    for first in range(start, end - 1, 32):
                        portions.append(line.points[first:min(first + 33, end)])
        layers[name] = [shapely.LineString(portion) for portion in portions]
    return projection, layers


def measure(path, proj, transformer, index):
    starts, ends = [], []
    for part in path_parts(path):
        longitude = (part[:, 0] - proj['bx']) / proj['ax']
        northing = np.radians((part[:, 1] - proj['dy']) / proj['cy'])
        latitude = np.degrees(np.arctan(np.sinh(northing)))
        xy = np.column_stack(transformer.transform(longitude, latitude))
        starts.append(xy[:-1])
        ends.append(xy[1:])
    starts = np.concatenate(starts)
    deltas = np.concatenate(ends) - starts
    distances = np.linalg.norm(deltas, axis=1)
    nonzero = distances > 0
    starts, deltas, distances = starts[nonzero], deltas[nonzero], distances[nonzero]
    intervals = np.ceil(distances / MAX_INTERVAL).astype(int)
    weights = np.repeat(distances / intervals, intervals)
    offsets = np.repeat(np.cumsum(intervals) - intervals, intervals)
    fractions = (np.arange(len(weights)) - offsets + 0.5) / np.repeat(intervals, intervals)
    sample = np.repeat(starts, intervals, axis=0) + np.repeat(deltas, intervals, axis=0) * fractions[:, None]
    pairs, nearest = index.query_nearest(shapely.points(sample), all_matches=False, return_distance=True)
    if len(nearest) != len(weights):
        raise RuntimeError('Sınır örneklerinden bazılarının uzaklığı hesaplanamadı')
    close = [weights[pairs[0, nearest <= limit]].sum() for limit in THRESHOLDS]
    return weights.sum(), close


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('hgm', type=Path)
    parser.add_argument('output', type=Path)
    args = parser.parse_args()
    projection, layers = reference_layers(args.hgm)
    province_lines = [*layers['Ülke_Sınırı'], *layers['İl_Sınırı']]
    district_lines = [*province_lines, *layers['İlçe_Sınırı']]
    transformer = Transformer.from_crs('EPSG:4326', projection, always_xy=True)
    maps = variables('harita.js')
    vectors = maps['VECTOR_MAP_DATA']
    proj = variables('raster.js')['MAP_META']['proj']
    output = {'aralik_m': MAX_INTERVAL, 'esikler_m': THRESHOLDS}
    for level, records, shapes, lines in [
        ('iller', maps['TURKEY_PROVINCES'], vectors['provinceShapes'], province_lines),
        ('ilceler', vectors['districts'], vectors['districtShapes'], district_lines),
    ]:
        index = STRtree(lines)
        total_length = 0
        total_close = np.zeros(len(THRESHOLDS))
        results = []
        for record, path in zip(records, shapes, strict=True):
            length, close = measure(path, proj, transformer, index)
            total_length += length
            total_close += close
            names = (
                {'plaka': record['plate'], 'il': record['name']}
                if level == 'iller' else
                {'plaka': record['pl'], 'il': record['p'], 'ilce': record['n']}
            )
            results.append({**names, 'sinir_km': round(length / 1000, 3),
                            'esik_icinde_yuzde': [round(100 * part / length, 2) for part in close]})
        output[level] = {
            'toplam_sinir_km': round(total_length / 1000, 3),
            'esik_icinde_yuzde': [round(100 * part / total_length, 2) for part in total_close],
            'kayitlar': results,
        }
    args.output.write_text(json.dumps(output, indent=2, ensure_ascii=False) + '\n')


if __name__ == '__main__':
    main()
