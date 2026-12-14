import { ChangeDetectorRef, Component, ChangeDetectionStrategy, EventEmitter, Input, OnInit, Output, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Observable, finalize } from 'rxjs';
import { RestService } from '../services/rest.service';

import * as Models from '../models';

@Component({
  selector: 'app-dialog-create-profile',
  imports: [CommonModule, FormsModule],
  templateUrl: './dialog-create-profile.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './dialog-create-profile.component.scss'
})
export class DialogCreateProfileComponent implements OnInit {
  @Input() isEdit: boolean = false;
  @Input() currentProfileId: number | null = null;

  @Output() closeDialog = new EventEmitter<void>();

  profile: Models.Profile = new Models.Profile('', 0);
  profileImages: string[] = Models.ProfileImages;

  selectedImage: string | null = null;
  selectedImageIndex: number | null = null;
  loading: boolean = false;
  loadingBtn: 'add' | 'edit' | 'delete' = 'add';

  private readonly cdr = inject(ChangeDetectorRef);
  private readonly rest = inject(RestService);

  /** Loads profile when editing. */
  ngOnInit(): void {
    if (!this.isEdit || !this.currentProfileId) return;

    this.rest.getProfile(this.currentProfileId).subscribe({
      next: (data) => {
        this.profile = data;
        this.selectedImageIndex = this.profile.avatar_id;
        this.selectedImage = this.profileImages[this.selectedImageIndex];
        this.cdr.detectChanges();
      },
      error: (err) => console.error('Error fetching profile:', err)
    });
  }

  /** Selects avatar, or deselects if already selected. */
  selectImage(index: number) {
    if (index === this.selectedImageIndex) {
      this.selectedImage = null;
      this.selectedImageIndex = null;
    } else {
      this.selectedImage = this.profileImages[index];
      this.selectedImageIndex = index;
    }
  }

  /** Saves profile (create or update). */
  createOrEdit() {
    this.profile.avatar_id = this.selectedImageIndex ?? 0;
    if (this.isEdit) {
      this.run('edit', this.rest.updateProfile(this.profile.id!, this.profile));
    } else {
      const { id, ...payload } = this.profile;
      this.run('add', this.rest.addProfile(payload));
    }
  }

  /** Deletes profile. */
  delete() {
    this.run('delete', this.rest.deleteProfile(this.profile.id!));
  }

  /** Closes dialog without saving. */
  close() {
    this.closeDialog.emit();
  }

  /** Runs request with loading state on given button, closes dialog on success. */
  private run(button: 'add' | 'edit' | 'delete', request: Observable<unknown>): void {
    this.loading = true;
    this.loadingBtn = button;
    this.cdr.detectChanges();

    request
      .pipe(finalize(() => {
        this.loading = false;
        this.cdr.detectChanges();
      }))
      .subscribe({
        next: () => this.closeDialog.emit(),
        error: (error) => console.error(`Error (${button}) profile:`, error)
      });
  }
}
