import { encodeBarcode } from './encode';
import { useRef } from 'react';
import type { BarcodeProps } from '../../types';

export function Barcode({
  value,
  format = 'CODE128',
  width = 280,
  height = 80,
  displayValue = true,
  showDownload = true,
  className = '',
}: BarcodeProps) {
  const svgRef = useRef<SVGSVGElement>(null);

  const bits = encodeBarcode(value, format);
  if (!bits || !Number.isFinite(width) || !Number.isFinite(height) || width < bits.length || height <= 0) {
    const message = bits === undefined ? 'Unsupported barcode format' :
      !bits ? 'Invalid barcode value' : 'Barcode dimensions are too small';
    return <div className={className} role="status">{message}</div>;
  }

  const totalHeight = height + (displayValue ? 20 : 0);
  const moduleWidth = Math.floor(width / bits.length);
  const offset = Math.floor((width - moduleWidth * bits.length) / 2);

  const handleDownload = () => {
    const svg = svgRef.current;
    if (!svg) return;
    const data = new XMLSerializer().serializeToString(svg);
    const blob = new Blob([data], { type: 'image/svg+xml' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'barcode.svg';
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className={`wx-adv-barcode ${className}`}>
      <svg
        ref={svgRef}
        width={width}
        height={totalHeight}
        aria-label={`Barcode: ${value}`}
        role="img"
      >
        <rect width={width} height={totalHeight} fill="white" />
        <g fill="black" shapeRendering="crispEdges">
          {Array.from(bits.matchAll(/1+/g), match => (
            <rect key={match.index} x={offset + match.index! * moduleWidth}
              width={match[0].length * moduleWidth} height={height} />
          ))}
        </g>
        {displayValue && (
          <text x={width / 2} y={height + 14} textAnchor="middle" fontSize="12" fontFamily="monospace">
            {value}
          </text>
        )}
      </svg>
      {showDownload && (
        <button className="wx-adv-barcode__download-btn" onClick={handleDownload} type="button">
          ⬇ Download SVG
        </button>
      )}
    </div>
  );
}
