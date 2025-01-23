export class KrameriusViewState {
    pid: string;
    view: string;

    static create(pid: string, view: string): KrameriusViewState {
        const item = new KrameriusViewState();
        item.pid = pid;
        item.view = view;
        return item;
    }
}
