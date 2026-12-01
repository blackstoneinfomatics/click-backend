
export interface SendEmailInput {
  to: string;
  subject: string;
  htmlContent: string;
  textContent?: string;
}
