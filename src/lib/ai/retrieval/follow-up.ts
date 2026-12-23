import { STOP_WORDS } from "./knowledge-retriever";
import { tokenizeAndNormalize } from "./multilingual-normalizer";

/** Words that ask about something without saying what: "how much is that", "كم سعره", "was kostet das". Normalized. */
const NO_TOPIC = new Set([
  "how", "much", "many", "long", "far", "often", "cost", "costs", "price", "prices", "rate", "rates", "pay", "charge", "fee",
  "time", "times", "when", "hour", "hours", "open", "close", "start", "end", "get", "go", "reach", "there", "here", "this", "that",
  "these", "those", "one", "about", "more", "detail", "details", "tell", "me", "they", "them", "their", "take", "last", "also", "else", "then", "ok", "yes", "please", "thanks", "available",
  "كم", "وكم", "بكم", "سعر", "السعر", "سعره", "سعرها", "تكلفه", "التكلفه", "تكلفته", "تكلفتها", "متي", "ومتي", "موعد", "موعده", "موعدها", "وقت", "الوقت",
  "ساعه", "الساعه", "وكيف", "اصل", "اذهب", "هناك", "ذلك", "هذا", "هذه", "المزيد", "التفاصيل", "تفاصيل",
  "was", "viel", "wieviel", "kostet", "kosten", "preis", "preise", "wann", "uhr", "uhrzeit", "dort", "dorthin", "komme", "hin", "dies", "mehr", "dahin",
  "combien", "coute", "cout", "prix", "quand", "heure", "tarif", "bas", "aller", "cela", "ca", "plus", "quel", "quelle", "elle", "il",
  "cuanto", "cuesta", "cuestan", "precio", "precios", "cuando", "hora", "que", "alli", "llegar", "eso", "esto", "mas",
]);

/** Words that can point back, and the phrases in which "it" means nothing: "is it possible to ...". */
const POINTS_BACK = /\b(it|its|they|them|their)\b/i;
const EMPTY_IT = /\b(is|was|would|will) it (possible|ok|okay|allowed|permitted|safe|necessary|worth|true)\b/gi;

/** The tokenizer also adds a singular for words ending in "s", so "does" arrives with "doe". */
const namesNothing = (token: string) => [token, `${token}s`].some((t) => STOP_WORDS.has(t) || NO_TOPIC.has(t));

const hasTopic = (question: string) => tokenizeAndNormalize(question).some((token) => !namesNothing(token));

/** "Does it have a balcony?" points back. "Tell me about the Double Room and what beds it has" does not: the topic comes first. */
function pointsBack(question: string): boolean {
  const text = question.replace(EMPTY_IT, " ");
  const at = text.search(POINTS_BACK);
  return at >= 0 && !hasTopic(text.slice(0, at));
}

/**
 * What to search for. A question with a topic of its own is searched as it is, so a new topic never brings back the
 * previous answer. "How much is it?" means the last topic, and "Does it have a balcony?" means both together.
 */
export function buildSearchQuery(question: string, earlierQuestions: string[] = []): string {
  const ownTopic = hasTopic(question);
  if (ownTopic && !pointsBack(question)) {
    return question;
  }
  const lastTopic = [...earlierQuestions].reverse().find((earlier) => hasTopic(earlier) && !pointsBack(earlier));
  if (!lastTopic) {
    return question;
  }
  return ownTopic ? `${question} ${lastTopic}` : lastTopic;
}
