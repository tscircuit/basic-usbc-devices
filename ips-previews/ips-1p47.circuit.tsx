import { IpsDisplay, panels } from '../ips-display'

// Board with its screen in place, for viewing in 3D. Fabrication uses build-ips.tsx.
export default () => <IpsDisplay panel={panels.tall} screenGap={3.6} />
