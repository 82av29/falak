import { Filesystem, Directory } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';

export async function shareFile(name: string, base64: string, title: string) {
  await Filesystem.writeFile({ path: name, data: base64, directory: Directory.Cache });
  const { uri } = await Filesystem.getUri({ path: name, directory: Directory.Cache });
  await Share.share({ files: [uri], dialogTitle: title });
}
export const b64 = (s: string) => btoa(unescape(encodeURIComponent(s)));
