/**
 * @jest-environment node
 */
// AI-assisted: see AI-ATTRIBUTION.md

import { instance, mock, verify, when } from "@typestrong/ts-mockito";
import { ServerFacade } from "../../src/model/network/ServerFacade";
import {
  PostStatusPresenter,
  PostStatusView,
} from "../../src/presenter/PostStatusPresenter";

jest.setTimeout(30000);

describe("Post status integration", () => {
  it("posts a status and verifies that it appears in the user's story", async () => {
    const facade = new ServerFacade();

    const [user, authToken] = await facade.login({
      alias: "@m4b_follower_00001",
      password: "M4bTestPassword123!",
    });

    try {
      const mockView = mock<PostStatusView>();

      when(mockView.displayInfoMessage("Posting status...", 0)).thenReturn(
        "posting-toast",
      );

      const presenter = new PostStatusPresenter(instance(mockView));

      const post = `Integration test status ${Date.now()}`;

      const beforePost = Date.now();

      await presenter.submitPost(post, authToken, user);

      const afterPost = Date.now();

      verify(mockView.displayInfoMessage("Successfully Posted!", 2000)).once();

      const [statuses] = await facade.getStory({
        token: authToken.token,
        userAlias: user.alias,
        pageSize: 10,
        lastItem: null,
      });

      const postedStatus = statuses.find((status) => status.dto.post === post);

      expect(postedStatus).toBeDefined();

      expect(postedStatus!.dto.post).toBe(post);
      expect(postedStatus!.dto.user).toEqual(user.dto);

      expect(postedStatus!.dto.timestamp).toBeGreaterThanOrEqual(beforePost);

      expect(postedStatus!.dto.timestamp).toBeLessThanOrEqual(afterPost);
    } finally {
      await facade.logout({
        token: authToken.token,
      });
    }
  });
});
