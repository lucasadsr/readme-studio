/** Where the browser keeps the draft. */
export const DRAFT_KEY = "readme-studio";

/**
 * Runs before the first paint. The server always sends the start screen, so this hides it
 * from people whose draft is about to open, and paints the page in the theme they chose.
 */
export const draftScript = `try{const{state:s}=JSON.parse(localStorage.getItem("${DRAFT_KEY}")),r=document.documentElement;` +
  `if(s.config&&s.data){r.dataset.theme=s.config.theme;r.dataset.draft=""}}catch{}`;

/** From here on, the studio itself decides what to show. */
export const showStudio = () => { delete document.documentElement.dataset.draft; };
