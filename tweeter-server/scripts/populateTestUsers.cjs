// AI-assisted: see AI-ATTRIBUTION.md

const { DynamoDBClient } = require("@aws-sdk/client-dynamodb");
const {
  DynamoDBDocumentClient,
  BatchWriteCommand,
} = require("@aws-sdk/lib-dynamodb");
const bcrypt = require("bcryptjs");

const client = DynamoDBDocumentClient.from(
  new DynamoDBClient({ region: "us-west-2" }),
);

const usersTable = process.env.USERS_TABLE;
const followsTable = process.env.FOLLOWS_TABLE;

const userCount = 10000;
const authorAlias = "@m4b_author";
const password = "M4bTestPassword123!";

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function batchWrite(tableName, items) {
  for (let i = 0; i < items.length; i += 25) {
    let pending = items.slice(i, i + 25).map((item) => ({
      PutRequest: { Item: item },
    }));

    let attempt = 0;

    while (pending.length > 0) {
      const result = await client.send(
        new BatchWriteCommand({
          RequestItems: {
            [tableName]: pending,
          },
        }),
      );

      pending = result.UnprocessedItems?.[tableName] ?? [];

      if (pending.length > 0) {
        if (attempt >= 15) {
          throw new Error("Exceeded maximum write retries");
        }

        await sleep(Math.min(100 * 2 ** attempt, 5000));
        attempt++;
      }
    }

    if ((i + 25) % 500 === 0 || i + 25 >= items.length) {
      console.log(
        `${tableName}: ${Math.min(i + 25, items.length)}/${items.length}`,
      );
    }

    await sleep(150);
  }
}

async function populate() {
  if (!usersTable || !followsTable) {
    throw new Error("Missing required table environment variables");
  }

  const passwordHash = await bcrypt.hash(password, 10);

  const users = [];
  const follows = [];

  users.push({
    alias: authorAlias,
    profile: {
      alias: authorAlias,
      firstName: "Test",
      lastName: "Author",
      imageUrl: "",
    },
    passwordHash,
    followerCount: userCount,
    followeeCount: 0,
  });

  for (let i = 1; i <= userCount; i++) {
    const alias = `@m4b_follower_${String(i).padStart(5, "0")}`;

    users.push({
      alias,
      profile: {
        alias,
        firstName: "Test",
        lastName: `Follower ${i}`,
        imageUrl: "",
      },
      passwordHash,
      followerCount: 0,
      followeeCount: 1,
    });

    follows.push({
      follower_alias: alias,
      followee_alias: authorAlias,
    });
  }

  console.log("Creating test users...");
  await batchWrite(usersTable, users);

  console.log("Creating follower relationships...");
  await batchWrite(followsTable, follows);

  console.log("Finished populating the database!");
}

populate().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
