// @polsia:user-owned — type declaration for the disposable email domain list.

declare module 'email-disposable' {
  export const domainsList: string[];
  export default function isDisposable(email: string): boolean;
}
