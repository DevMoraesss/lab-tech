import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { findTrack, lessonsOfTrack } from '../../shared/lessons';
import { lessonStatus } from '../../shared/progress/progress';
import { ProgressStore } from '../../shared/progress/progress-store';
import { trackStatus } from '../home/track-stages/track-status';
import { NotFoundPage } from '../not-found/not-found-page';

/** Rota /trilhas/:code: a trilha e as lições prontas dela, em cards no estilo do Início, com o progresso do aluno. */
@Component({
  selector: 'app-track-page',
  imports: [RouterLink, NotFoundPage],
  templateUrl: './track-page.html',
  styleUrl: './track-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TrackPage {
  readonly code = input(''); // parâmetro :code da rota, em minúsculas (ex.: "log")

  private readonly progress = inject(ProgressStore);

  protected readonly info = computed(() => findTrack(this.code()));
  protected readonly status = computed(() => {
    const info = this.info();
    return info ? trackStatus(info.track) : null;
  });
  protected readonly lessons = computed(() => {
    const info = this.info();
    const saved = this.progress.lessons();
    return info
      ? lessonsOfTrack(info.track.code).map((entry) => ({
          ...entry,
          number: String(entry.order).padStart(2, '0'),
          status: lessonStatus(saved[entry.id]),
        }))
      : [];
  });

  // "Seu progresso: 3 de 8 lições concluídas", só para quem já abriu alguma lição da trilha.
  protected readonly mine = computed(() => {
    const lessons = this.lessons();
    if (!lessons.some((entry) => entry.status)) return null;
    const done = lessons.filter((entry) => entry.status?.done).length;
    return `Seu progresso: ${done} de ${lessons.length} ${lessons.length === 1 ? 'lição concluída' : 'lições concluídas'}`;
  });
}
