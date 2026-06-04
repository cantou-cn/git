const forbiddenKeywords = [
  "替考",
  "代考",
  "作弊",
  "帮考",
  "考试答案",
  "枪手",
  "代写考试",
  "论文代写",
  "刷课",
  "伪造"
];

function checkContentSafety(fields) {
  const text = Object.values(fields)
    .filter((value) => typeof value === "string")
    .join(" ")
    .toLowerCase();

  const matched = forbiddenKeywords.filter((word) => text.includes(word.toLowerCase()));
  return {
    safe: matched.length === 0,
    matched
  };
}

module.exports = {
  forbiddenKeywords,
  checkContentSafety
};
