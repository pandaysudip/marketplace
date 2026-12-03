import LoginButtons from '@app/shared/LoginButtons';
import { config } from '../../config';
export default function Login() { return <><h1>Log in</h1><LoginButtons accent={config.accent} /></>; }
