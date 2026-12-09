import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import type { Lesson } from '@content/schema/lesson';
import { lessonsOfTrack } from '../../shared/lessons';
import { ProgressStore } from '../../shared/progress/progress-store';
import { NotFoundPage } from '../not-found/not-found-page';
import { LessonPlayer } from './lesson-player/lesson-player';

/** Rota /licao/:id: a lição (aberta pelo lessonResolver) e, ao lado, as lições da mesma trilha. */
@Component({
  selector: 'app-lesson-page',
  imports: [RouterLink, LessonPlayer, NotFoundPage],
  templateUrl: './lesson-page.html',
  styleUrl: './lesson-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LessonPage {
  readonly lesson = input<Lesson | null>(null); // vem do resolver da rota (null = id que não existe)

  private readonly progress = inject(ProgressStore);

  protected readonly trackLessons = computed(() => {
    const lesson = this.lesson();
    const saved = this.progress.lessons();
    return lesson
      ? lessonsOfTrack(lesson.trackCode).map((entry) => ({
          ...entry,
          number: String(entry.order).padStart(2, '0'),
          done: saved[entry.id]?.done ?? false,
        }))
      : [];
  });

  // "3/8" (concluídas/total) depois que o progresso salvo entra; antes disso, "8 lições", como no HTML do build.
  protected readonly count = computed(() => {
    const total = this.trackLessons().length;
    if (this.progress.loaded()) return { short: `${this.trackLessons().filter((e) => e.done).length}/${total}`, hidden: ' lições concluídas' };
    return { short: total === 1 ? '1 lição' : `${total} lições`, hidden: '' };
  });

  protected readonly nextLesson = computed(
    () => this.trackLessons().find((entry) => entry.order === (this.lesson()?.order ?? 0) + 1) ?? null,
  );

  protected readonly trackLink = computed(() => `/trilhas/${this.lesson()?.trackCode.toLowerCase() ?? ''}`);
}
