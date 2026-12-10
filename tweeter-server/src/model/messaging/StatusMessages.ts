import { StatusDto } from "tweeter-shared";

export interface StatusMessage {
  authorAlias: string;
  status: StatusDto;
}

export interface FeedUpdateMessage {
  followerAliases: string[];
  status: StatusDto;
}
