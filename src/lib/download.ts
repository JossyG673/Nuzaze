/** NUZAZE — local file export helpers.
 *
 * On the web the file is saved through a normal download link. Inside the
 * Android WebView shell (Capacitor) blob downloads are not supported by the
 * WebView, so the file is written to the app cache and handed to Android's
 * share/save sheet. Nothing is uploaded: the share sheet is user-controlled.
 */

function nativePlatform(): boolean {
  const capacitor = (globalThis as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor;
  return Boolean(capacitor?.isNativePlatform?.());
}

function notify(message: string): void {
  window.dispatchEvent(new CustomEvent('nuzaze:toast', { detail: message }));
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result ?? '');
      resolve(result.slice(result.indexOf(',') + 1));
    };
    reader.onerror = () => reject(reader.error ?? new Error('file-read-failed'));
    reader.readAsDataURL(blob);
  });
}

function safeName(filename: string): string {
  return filename.replace(/[\\/:*?"<>|]+/g, '-').slice(0, 120) || 'nuzaze-export';
}

async function saveNatively(blob: Blob, filename: string): Promise<void> {
  const [{ Filesystem, Directory }, { Share }] = await Promise.all([
    import('@capacitor/filesystem'),
    import('@capacitor/share'),
  ]);
  const name = safeName(filename);
  const base64 = await blobToBase64(blob);
  const written = await Filesystem.writeFile({
    path: name,
    data: base64,
    directory: Directory.Cache,
    recursive: true,
  });
  await Share.share({
    title: name,
    text: 'ኑዛዜ — የግል ፋይል',
    files: [written.uri],
    dialogTitle: 'አስቀምጥ ወይም አጋራ',
  });
}

function anchorDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export function downloadBlob(blob: Blob, filename: string): void {
  if (nativePlatform()) {
    void saveNatively(blob, filename)
      .then(() => notify('ፋይሉ ተዘጋጅቷል — አስቀምጥ ወይም አጋራ'))
      .catch(() => notify('ፋይሉን ማስቀመጥ አልተቻለም'));
    return;
  }
  anchorDownload(blob, filename);
}

export function downloadText(content: string, filename: string, mime = 'text/plain;charset=utf-8'): void {
  downloadBlob(new Blob([content], { type: mime }), filename);
}

export function downloadJson(value: unknown, filename: string): void {
  downloadText(JSON.stringify(value, null, 2), filename, 'application/json');
}
