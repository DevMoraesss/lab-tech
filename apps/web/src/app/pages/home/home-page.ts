import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import tracksJson from '@content/tracks.json';
import type { TracksContent } from '@content/schema/tracks';
import { LESSON_CYCLE_COLORS, METHOD_STEP_COLORS } from '../../shared/palette';
import { HeroScene } from './hero-scene/hero-scene';
import { TrackStages } from './track-stages/track-stages';

const content: TracksContent = tracksJson;

// "Começar pelo começo" leva à primeira lição pronta, na ordem das etapas.
const firstLesson = content.stages.flatMap((stage) => stage.tracks).find((track) => track.lessons.length > 0)
  ?.lessons[0];

@Component({
  selector: 'app-home-page',
  imports: [RouterLink, HeroScene, TrackStages],
  templateUrl: './home-page.html',
  styleUrl: './home-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HomePage {
  protected readonly stages = content.stages;
  protected readonly method = content.method.map((name, i) => ({ name, color: METHOD_STEP_COLORS[i] }));
  protected readonly cycle = content.lessonCycle.map((item, i) => ({ ...item, color: LESSON_CYCLE_COLORS[i] }));
  protected readonly startLink = firstLesson ? `/licao/${firstLesson}` : '/';
}
