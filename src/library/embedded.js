import { gunzipSync } from 'fflate';

// Bundled only on disk. Each item can be read independently, including in
// file viewers without fetch() or a native decompression stream.
const decoder = new TextDecoder();
function bytesFromBase64(encoded) {
  if (Uint8Array.fromBase64) return Uint8Array.fromBase64(encoded);
  const binary = atob(encoded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}
const decode = (encoded) => JSON.parse(decoder.decode(gunzipSync(bytesFromBase64(encoded))));

export function embeddedReaders({ studies, reviews, search }) {
  return {
    readBody: (id) => decode(studies[id]),
    readReviews: (i) => decode(reviews[i]),
    readSearch: () => decode(search),
  };
}
