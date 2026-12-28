/**
 * Οι τύποι του jsdom που χρησιμοποιεί η εισαγωγή του παλιού site (κύμα 8.1).
 * Το jsdom δεν έχει δικούς του τύπους και χρειαζόμαστε μόνο αυτό: HTML -> DOM.
 */
declare module 'jsdom' {
  export class JSDOM {
    constructor(html?: string)
    window: Window & typeof globalThis
  }
}
