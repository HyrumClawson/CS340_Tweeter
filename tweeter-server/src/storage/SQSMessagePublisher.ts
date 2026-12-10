import { SQSClient, SendMessageCommand } from "@aws-sdk/client-sqs";
import { MessagePublisher } from "../model/messaging/MessagePublisher";

export class SQSMessagePublisher<T> implements MessagePublisher<T> {
  public constructor(
    private readonly client: SQSClient,
    private readonly queueUrl: string,
  ) {}

  public async publish(message: T): Promise<void> {
    await this.client.send(
      new SendMessageCommand({
        QueueUrl: this.queueUrl,
        MessageBody: JSON.stringify(message),
      }),
    );
  }
}
