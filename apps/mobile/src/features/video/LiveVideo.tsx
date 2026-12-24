import { WebView } from 'react-native-webview';
import { VIDEO_URL } from '../../config';

const PAGE = `
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <body style="margin:0;background:#000;color:#9c9c9c;font:14px sans-serif">
    <img src="${VIDEO_URL}" style="width:100%;height:100vh;object-fit:contain"
         onerror="document.body.textContent = 'The camera is not reachable.'">
  </body>`;

/** Phones show the MJPEG stream in a web view, because Image cannot play it. */
export function LiveVideo() {
  return (
    <WebView
      source={{ html: PAGE }}
      originWhitelist={['*']}
      scrollEnabled={false}
      style={{ aspectRatio: 16 / 9, backgroundColor: '#000' }}
    />
  );
}
