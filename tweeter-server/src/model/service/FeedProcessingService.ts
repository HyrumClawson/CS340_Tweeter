import { FollowDAO } from "../dao/FollowDAO";
import { StatusDAO } from "../dao/StatusDAO";
import { MessagePublisher } from "../messaging/MessagePublisher";
import { StatusMessage, FeedUpdateMessage } from "../messaging/StatusMessages";

export class FeedProcessingService {
  public constructor(
    private readonly followDao: FollowDAO,
    private readonly statusDao: StatusDAO,
    private readonly feedPublisher: MessagePublisher<FeedUpdateMessage>,
  ) {}

  public async processFollowers(message: StatusMessage): Promise<void> {
    let lastAlias: string | undefined;
    let hasMore: boolean;

    do {
      const [followerAliases, more] = await this.followDao.page(
        message.authorAlias,
        "followers",
        25,
        lastAlias,
      );

      if (followerAliases.length > 0) {
        await this.feedPublisher.publish({
          followerAliases,
          status: message.status,
        });
      }

      lastAlias = followerAliases.at(-1);
      hasMore = more;
    } while (hasMore);
  }

  public async updateFeeds(message: FeedUpdateMessage): Promise<void> {
    await this.statusDao.save("feed", message.followerAliases, message.status);
  }
}
