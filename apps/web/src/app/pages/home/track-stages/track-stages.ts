import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { RouterLink } from '@angular/router';
import type { Stage } from '@content/schema/tracks';
import { trackStatus } from './track-status';

@Component({
  selector: 'app-track-stages',
  imports: [NgTemplateOutlet, RouterLink],
  templateUrl: './track-stages.html',
  styleUrl: './track-stages.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TrackStages {
  readonly stages = input.required<Stage[]>();

  // Cada trilha já sai com o selo calculado, para o template só mostrar.
  protected readonly view = computed(() =>
    this.stages().map((stage) => ({
      ...stage,
      tracks: stage.tracks.map((track) => ({ ...track, status: trackStatus(track) })),
    })),
  );
}
