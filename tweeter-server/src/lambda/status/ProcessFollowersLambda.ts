import type { SQSEvent } from "aws-lambda";
import { StatusMessage } from "../../model/messaging/StatusMessages";
import { feedProcessingService } from "../../services";

export const handler = async (event: SQSEvent): Promise<void> => {
  for (const record of event.Records) {
    const message: StatusMessage = JSON.parse(record.body);

    await feedProcessingService.processFollowers(message);
  }
};
