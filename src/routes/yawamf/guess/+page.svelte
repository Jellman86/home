<script lang="ts">
	import { tick } from 'svelte';
	import { base } from '$app/paths';
	import Seo from '$lib/Seo.svelte';
	import { breadcrumb } from '$lib/structured';
	import { nextRound, questions, verdict } from '$lib/yawamf/quiz';

	let round = $state(0);
	let answers = $state<string[]>([]);
	let choices = $state<HTMLElement>();
	let next = $state<HTMLButtonElement>();

	const finished = $derived(round >= questions.length);
	const question = $derived(questions[Math.min(round, questions.length - 1)]);
	const given = $derived(answers[round]);
	const right = $derived(answers.filter((answer, i) => answer === questions[i].answer).length);
	const photo = (file: string) => `${base}/media/yawamf/birds/${file}.webp`;
	const thumb = (file: string) => `${base}/media/yawamf/birds/thumbs/${file}.webp`;

	async function answer(choice: string) {
		if (finished || answers[round] !== undefined) return;
		answers[round] = choice;
		await tick();
		next?.focus();
	}
	async function advance() {
		const target = nextRound(round, answers[round] !== undefined, questions.length);
		if (target === round) return;
		round = target;
		await tick();
		if (finished) next?.focus();
		else choices?.querySelector('button')?.focus();
	}
	async function restart() {
		round = 0;
		answers = [];
		await tick();
		choices?.querySelector('button')?.focus();
	}
</script>

<Seo
	title="Guess the bird: eight real feeder photos | YA-WAMF"
	description="A quick quiz with eight real photos from a garden bird feeder. Name each one, then see how sure the model was."
	theme="#ffd93b"
	icon="yawamf"
	card="yawamf-guess"
	cardAlt="Guess the bird, a quiz with real feeder photos"
	structured={[breadcrumb('yawamf', 'YA-WAMF', '/yawamf/guess/')]}
/>
<svelte:head>
	<!-- The next photo is fetched early so it never pops in late. -->
	{#if questions[round + 1]}<link rel="prefetch" as="image" href={photo(questions[round + 1].photo)} />{/if}
</svelte:head>

<div class="wrap game">
	<div class="picture">
		{#if finished}
			<ul class="recap">
				{#each questions as q, i (q.photo)}
					<li class:wrong={answers[i] !== q.answer}>
						<img src={thumb(q.photo)} alt="" width="84" height="84" />
						<b>{q.answer}</b>
						<span>{answers[i] === q.answer ? 'You got it' : `You said ${answers[i].toLowerCase()}`}</span>
					</li>
				{/each}
			</ul>
		{:else}
			{#key round}
				<img
					src={photo(question.photo)}
					width="700"
					height="700"
					alt={given ? question.answer : `Photo ${round + 1} of ${questions.length}, for you to identify`}
				/>
			{/key}
		{/if}
	</div>
	<div>
		<h1>Guess the bird</h1>
		<div class="dots" aria-hidden="true">
			{#each questions as q, i (q.photo)}
				<i
					class:right={answers[i] === q.answer}
					class:wrong={answers[i] !== undefined && answers[i] !== q.answer}
					class:now={i === round && !given}
				></i>
			{/each}
		</div>
		{#if !finished}
			<div class="answers" bind:this={choices}>
				{#each question.choices as choice (choice)}
					<button
						type="button"
						disabled={given !== undefined}
						class:yes={given && choice === question.answer}
						class:missed={given === choice && choice !== question.answer}
						onclick={() => answer(choice)}
					>
						{choice}
					</button>
				{/each}
			</div>
		{/if}
		<div class="result" aria-live="polite">
			{#if finished}
				<h2>You got {right} out of {questions.length}.</h2>
				<p>{verdict(right, questions.length)}</p>
			{:else if given}
				<p>
					<b>{given === question.answer ? 'Yes, ' : 'It’s a '}{question.answer.toLowerCase()}.</b>
					The model said the same, and was {question.score}% sure.
					{#if question.score < 75}Only just enough to name it.{/if}
				</p>
			{:else}
				<p>Photo {round + 1} of {questions.length}. Who’s this?</p>
			{/if}
		</div>
		{#if finished}
			<div class="row">
				<button class="btn" type="button" bind:this={next} onclick={restart}>Play again</button>
				<a class="btn outline" href="{base}/yawamf/visitors/">Meet the regulars</a>
			</div>
		{:else if given}
			<div class="row">
				<button class="btn" type="button" bind:this={next} onclick={advance}>
					{round < questions.length - 1 ? 'Next photo' : 'See your score'}
				</button>
			</div>
		{/if}
	</div>
</div>

<style>
	.game {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: clamp(24px, 4vw, 64px);
		align-items: start;
		min-height: 74vh;
		padding-block: clamp(16px, 3vw, 40px) clamp(40px, 6vw, 80px);
	}
	.picture {
		width: 100%;
		max-height: min(70vh, 640px);
		overflow: hidden;
		border-radius: 28px;
		background: var(--navy);
		aspect-ratio: 1;
	}
	.picture > img {
		width: 100%;
		height: 100%;
		object-fit: cover;
		animation: arrive 0.35s;
	}
	.dots {
		display: flex;
		gap: 6px;
		margin-top: 18px;
	}
	.dots i {
		width: 22px;
		height: 8px;
		border-radius: 9px;
		background: #dcb000;
	}
	.dots .right {
		background: var(--navy);
	}
	.dots .wrong {
		background: #fff;
	}
	.dots .now {
		outline: 2px solid var(--navy);
		outline-offset: 2px;
	}
	.answers {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 10px;
		margin-top: 24px;
	}
	.answers button {
		min-height: 62px;
		padding: 6px 12px;
		border-radius: 16px;
		background: #fff;
		font-weight: 700;
		line-height: 1.2;
	}
	.answers button:not(:disabled):hover {
		background: var(--navy);
		color: #fff;
	}
	.answers button:disabled {
		cursor: default;
		opacity: 0.5;
	}
	.answers .yes:disabled {
		background: var(--navy);
		color: #fff;
		opacity: 1;
	}
	.answers .missed:disabled {
		opacity: 1;
		text-decoration: line-through;
	}
	.result {
		min-height: 62px;
		margin-top: 20px;
		font-size: 20px;
	}
	.result h2 + p {
		margin-top: 8px;
	}
	.row {
		margin-top: 14px;
	}
	.recap {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 12px 16px;
		align-content: center;
		height: 100%;
		padding: 22px;
		color: #fff;
		font-size: 15px;
		line-height: 1.3;
	}
	.recap li {
		display: grid;
		grid-template-columns: clamp(44px, 6vw, 84px) minmax(0, 1fr);
		gap: 0 12px;
		align-items: center;
	}
	.recap img {
		grid-row: 1 / 3;
		width: 100%;
		aspect-ratio: 1;
		border-radius: 12px;
		object-fit: cover;
	}
	.recap b {
		align-self: end;
		font-size: 17px;
	}
	.recap span {
		align-self: start;
	}
	.recap .wrong span {
		color: var(--yellow);
	}

	@keyframes arrive {
		from {
			opacity: 0;
			transform: scale(1.04);
		}
	}

	@media (max-width: 800px) {
		.game {
			grid-template-columns: minmax(0, 1fr);
			min-height: 0;
		}
		.picture {
			max-height: 460px;
			margin-inline: auto;
			aspect-ratio: 1.1;
		}
		.picture:has(.recap) {
			max-height: none;
			aspect-ratio: auto;
		}
	}
</style>
