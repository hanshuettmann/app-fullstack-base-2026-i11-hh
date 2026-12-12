interface ResponseListener {
  handlerResponse(status: number, result: string): void;
}