export enum PendingRequest {
  AUTO_START = 'auto-start',
  START = 'start',
}

export type PendingRequestType = {
  address: string;
  kind: PendingRequest.AUTO_START;
} | {
  kind: PendingRequest.START;
  tabId: number;
};
