import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

/** Group validator: sets `passwordsDoNotMatch` on the matching control if values differ. */
export function passwordMatchValidator(controlName: string, matchingControlName: string): ValidatorFn {
    return (group: AbstractControl): ValidationErrors | null => {
        const control = group.get(controlName);
        const matchingControl = group.get(matchingControlName);

        if (control && matchingControl && control.value !== matchingControl.value) {
            matchingControl.setErrors({ passwordsDoNotMatch: true });
            return { passwordsDoNotMatch: true };
        }
        matchingControl?.setErrors(null);
        return null;
    };
}
