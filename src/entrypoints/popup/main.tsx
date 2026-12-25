import { Surface } from '$features/app/app.context';
import { mountPage } from '$features/app/mount';
import PopupApp from '$features/popup/components/PopupApp';

const tabId = new URLSearchParams(location.search).get('tabId');

mountPage(Surface.POPUP, <PopupApp tabId={tabId === null ? null : Number(tabId)} />);
