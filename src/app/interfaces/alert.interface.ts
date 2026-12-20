/** Button in an alert, e.g. "Undo". */
export interface AlertAction {
    label: string;
    run: () => void;
}

export interface Alert {
    message: string;
    type: 'success' | 'error' | 'info' | 'warning';
    action?: AlertAction;
}
