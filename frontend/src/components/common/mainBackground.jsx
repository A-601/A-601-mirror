import Header from './Header';
export default function MainBackground({ children }) {
    return (
        <div className="fixed inset-0 bg-black flex items-center justify-center overflow-hidden">
            <Header/>
            {children}
        </div>
    );
}
