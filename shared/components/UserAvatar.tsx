export function UserAvatar({name, image}: { name: string; image?: string | null }) {
    return (
        <div
            className="flex h-8 w-8 items-center justify-center rounded-full bg-primary-container text-on-primary-container text-sm font-medium overflow-hidden border border-outline-variant">
            {image ? (
                <img src={image} alt={name} className="h-full w-full object-cover"/>
            ) : (
                <span>{name.charAt(0).toUpperCase()}</span>
            )}
        </div>
    );
}