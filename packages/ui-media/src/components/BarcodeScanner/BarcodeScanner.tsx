import type { BarcodeScannerProps } from '../../types';
import { CameraScanner } from '../CameraScanner/CameraScanner';

export function BarcodeScanner(props: BarcodeScannerProps) {
  return <CameraScanner {...props} kind="barcode" />;
}
