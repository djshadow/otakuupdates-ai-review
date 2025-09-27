import React from 'react';
import { Head } from '@inertiajs/react';
import Layout from '@/Layouts/Layout';

/**
 * ReviewGuidelines.jsx
 *
 * This page provides guidelines for writing reviews on novels, anime,
 * manga and dramas. It explains why reviews matter, offers tips for
 * crafting a helpful review, and outlines do's and don'ts. The
 * content is adapted from established community guidelines and
 * presented in a clear, spoiler‑friendly format.
 */
export default function ReviewGuidelines() {
  return (
    <Layout>
      <Head title="Review Guidelines" />
      <div className="container my-4">
        <h1 className="mb-3">Review Guidelines</h1>

        <h2 className="mt-4">Why Write a Review?</h2>
        <p className="mb-3">
          A thoughtful review helps others decide if they would enjoy a novel,
          anime, manga, or drama. Your feedback can guide readers and
          viewers and reward creators for their work. Even if you're new to
          reviewing, sharing your honest thoughts makes the community richer
          and helps build discussions around the series.
        </p>

        <h2 className="mt-4">Tips for a Helpful Review</h2>
        <ul>
          <li className="mb-2">
            Start with a brief, spoiler‑free summary of what the story is
            about so readers get context.
          </li>
          <li className="mb-2">
            Focus on why you liked or disliked the series: discuss the
            story, characters, writing style, artwork or animation, acting,
            music, pacing, or other elements specific to the medium.
          </li>
          <li className="mb-2">
            Give specific examples or reasons (for example: “I loved the
            main character’s determination because …” or “The plot twists
            were unpredictable and exciting”).
          </li>
          <li className="mb-2">
            Keep your tone respectful and helpful: explain positives and
            negatives in a fair way rather than just saying “good” or
            “bad”.
          </li>
          <li className="mb-2">
            Write clearly with correct grammar and spelling, using proper
            capitalization and punctuation, so your review is easy to
            read and understand.
          </li>
          <li className="mb-2">
            Keep the length reasonable – a few informative paragraphs are
            usually better than a single short comment. However, a
            longer detailed review is also fine if it’s constructive
            and on‑topic.
          </li>
          <li className="mb-2">
            Write in English (since this site’s content is in English)
            and avoid slang or jargon that might not be clear to all
            readers.
          </li>
          <li className="mb-2">
            Stay on topic: review the series itself (plot, characters,
            production), not things like update speed, translators, or
            unrelated personal anecdotes.
          </li>
        </ul>

        <h2 className="mt-4">Spoilers</h2>
        <p className="mb-3">
          Be careful with spoilers! If you discuss major plot twists or
          the ending, use spoiler formatting or clearly warn readers in
          advance. For example, wrap spoilers in the [spoiler] tag or
          put a “Spoiler Warning” heading. This way, people who haven’t
          read or watched far into the story can still enjoy it without
          having surprises revealed.
        </p>

        <h2 className="mt-4">Review Do’s and Don’ts</h2>
        <p className="mb-2">
          <strong>Do:</strong>
        </p>
        <ul>
          <li className="mb-2">
            Be honest and fair: explain what you enjoyed (and why) and
            what didn’t work for you. A balanced opinion is most
            helpful to others.
          </li>
          <li className="mb-2">
            Focus on the content (story, characters, art, etc.) and
            your experience of it. Comment on writing quality,
            acting/voice acting, animation, or cinematography as
            relevant.
          </li>
          <li className="mb-2">
            Use examples: mention specific characters, scenes, or
            elements that stood out. This makes your review concrete
            and helpful.
          </li>
          <li className="mb-2">
            Keep a respectful tone: it’s okay to criticize, but do so
            constructively and without insults. Your goal is to help
            others, not just rant.
          </li>
          <li className="mb-2">
            Remember that reviews are public: write as if you are giving
            advice to a friend considering the series.
          </li>
        </ul>
        <p className="mb-2">
          <strong>Don’t:</strong>
        </p>
        <ul>
          <li className="mb-2">Don’t give away big spoilers without warning or reveal the ending outright.</li>
          <li className="mb-2">Don’t write only one‑liners like “It’s good” or “I love it”. Instead, explain why.</li>
          <li className="mb-2">
            Don’t insult or harass the creators, translators, or other
            fans. Avoid profanity and ALL CAPS, which can come
            across as shouting.
          </li>
          <li className="mb-2">
            Don’t rant about unrelated issues (such as website
            performance or release schedules) – keep the focus on
            the story and production.
          </li>
          <li className="mb-2">Don’t include links, off‑site images, or advertising. External links are usually not allowed in reviews.</li>
          <li className="mb-2">Don’t reply to or quote other users’ reviews. Each review stands on its own.</li>
        </ul>
      </div>
    </Layout>
  );
}