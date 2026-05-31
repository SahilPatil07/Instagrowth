import { ExceptionFilter, Catch, ArgumentsHost, HttpException, HttpStatus, Logger } from '@nestjs/common';

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger('HttpExceptionFilter');

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<any>();
    const request = ctx.getRequest<any>();

    const status =
      exception instanceof HttpException
        ? exception.getStatus()
        : HttpStatus.INTERNAL_SERVER_ERROR;

    const message =
      exception instanceof HttpException
        ? exception.getResponse()
        : 'Internal server error';

    // Log the error detail
    this.logger.error(
      `${request.method} ${request.url} Status: ${status} - Error: ${
        typeof message === 'object' ? JSON.stringify(message) : message
      }`
    );
    if (!(exception instanceof HttpException)) {
      this.logger.error(exception);
    }

    const formattedMessage = typeof message === 'object' ? (message as any).message || message : message;

    response.status(status).send({
      statusCode: status,
      timestamp: new Date().toISOString(),
      path: request.url,
      message: formattedMessage,
    });
  }
}
