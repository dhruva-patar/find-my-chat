import fs from "fs";

const INPUT_PATH = "input/conversations.json";

function loadConversations() {
  if (!fs.existsSync(INPUT_PATH)) {
    console.error(`Missing ${INPUT_PATH}`);
    console.error("Place conversations.json inside input/");
    process.exit(1);
  }

  return JSON.parse(fs.readFileSync(INPUT_PATH, "utf8"));
}

const query = process.argv[2];

if (!query) {
  console.log('Usage: npm run find -- "session name or keyword"');
  process.exit(1);
}

const conversations = loadConversations();
const normalizedQuery = query.toLowerCase();

const titleMatches = [];
const textMatches = [];

conversations.forEach((conversation, index) => {
  const title = conversation.title || "(no title)";
  const titleHit = title.toLowerCase().includes(normalizedQuery);
  const textHit = JSON.stringify(conversation).toLowerCase().includes(normalizedQuery);

  if (titleHit) {
    titleMatches.push({ index, title });
  } else if (textHit) {
    textMatches.push({ index, title });
  }
});

console.log(`Search: "${query}"\n`);

console.log(`Title matches: ${titleMatches.length}`);
titleMatches.forEach((result) => {
  console.log(`${result.index}: ${result.title} [title]`);
});

console.log(`\nText-only matches: ${textMatches.length}`);
textMatches.forEach((result) => {
  console.log(`${result.index}: ${result.title} [text]`);
});