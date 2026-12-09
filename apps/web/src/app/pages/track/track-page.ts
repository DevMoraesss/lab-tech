import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { findTrack, lessonsOfTrack } from '../../shared/lessons';
import { trackStatus } from '../home/track-stages/track-status';
import { NotFoundPage } from '../not-found/not-found-page';

/** Rota /trilhas/:code: a trilha e as lições prontas dela, em cards no estilo do Início. */
@Component({
  selector: 'app-track-page',
  imports: [RouterLink, NotFoundPage],
  templateUrl: './track-page.html',
  styleUrl: './track-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TrackPage {
  readonly code = input(''); // parâmetro :code da rota, em minúsculas (ex.: "log")

  protected readonly info = computed(() => findTrack(this.code()));
  protected readonly status = computed(() => {
    const info = this.info();
    return info ? trackStatus(info.track) : null;
  });
  protected readonly lessons = computed(() => {
    const info = this.info();
    return info
      ? lessonsOfTrack(info.track.code).map((entry) => ({ ...entry, number: String(entry.order).padStart(2, '0') }))
      : [];
  });
}
