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
        500,
        lastAlias,
      );

      const publications: Promise<void>[] = [];

      for (let i = 0; i < followerAliases.length; i += 25) {
        publications.push(
          this.feedPublisher.publish({
            followerAliases: followerAliases.slice(i, i + 25),
            status: message.status,
          }),
        );
      }

      await Promise.all(publications);

      lastAlias = followerAliases.at(-1);
      hasMore = more;
    } while (hasMore);
  }

  public async updateFeeds(message: FeedUpdateMessage): Promise<void> {
    await this.statusDao.save("feed", message.followerAliases, message.status);
  }
}
