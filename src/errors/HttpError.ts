// export class HttpError extends Error {
//   readonly status: number;

//   constructor(status: number, message: string) {
//     super(message);
//     this.status = status;
//   }
// }

export interface ErrorDetail {
  field: string;
  message: string;
}

export class HttpError extends Error {
  readonly status: number;
  readonly details?: ErrorDetail[];

  constructor(status: number, message: string, details?: ErrorDetail[]) {
    super(message);
    this.status = status;
    this.details = details;
  }
}
