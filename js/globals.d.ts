// What the page gets from outside and the DOM typings do not know.
interface Window {
  /** the Claude artifact host, when the page runs inside Claude */
  // biome-ignore lint/suspicious/noExplicitAny: the host decides what each service returns
  claude?: { use(name: string): Promise<any> };
  /** Google Analytics */
  dataLayer?: IArguments[];
  // biome-ignore lint/suspicious/noExplicitAny: gtag takes whatever its commands take
  gtag?: (...args: any[]) => void;
}
interface Navigator {
  /** iOS: the page was opened from the home screen */
  standalone?: boolean;
  /** Network Information API (Chromium) */
  connection?: { saveData?: boolean };
}
