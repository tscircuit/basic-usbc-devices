import { IpsDisplay, panels } from '../../ips-display'

// Board with its screen in place, for viewing in 3D only.
export default () => <IpsDisplay panel={panels.round} screenGap={3.6} />
