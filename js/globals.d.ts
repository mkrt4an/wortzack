// What the page gets from outside and the DOM typings do not know.
interface Window {
  /** the Claude artifact host, when the page runs inside Claude */
  claude?: { use(name: string): Promise<any> };
  /** Google Analytics */
  dataLayer?: IArguments[];
  gtag?: (...args: any[]) => void;
}
interface Navigator {
  /** iOS: the page was opened from the home screen */
  standalone?: boolean;
  /** Network Information API (Chromium) */
  connection?: { saveData?: boolean };
}
