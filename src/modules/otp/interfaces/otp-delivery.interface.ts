import { OtpPurpose } from 'src/common/enums/otp-purpose.enum';

export interface OtpDeliveryParams {
  destination: string;
  otp: string;
  purpose: OtpPurpose;
}

export interface OtpDeliveryInterface {
  sendOtp(params: OtpDeliveryParams): Promise<void>;
}

export const OTP_DELIVERY = Symbol('OTP_DELIVERY');