class HttpClient {
  /** Sends an optional JSON body and returns the response, including HTTP errors. */
  public async sendRequest(method: string, url: string, body?: object | string | number | boolean | null): Promise<Response> {
    const options: RequestInit = { method };
    if (body !== undefined) {
      options.body = JSON.stringify(body);
      options.headers = { "Content-Type": "application/json" };
    }

    return fetch(url, options);
  }
}
