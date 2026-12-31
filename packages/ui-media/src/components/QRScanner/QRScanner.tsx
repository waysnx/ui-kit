import type { QRScannerProps } from '../../types';
import { CameraScanner } from '../CameraScanner/CameraScanner';

export function QRScanner(props: QRScannerProps) {
  return <CameraScanner {...props} kind="qr" />;
}
