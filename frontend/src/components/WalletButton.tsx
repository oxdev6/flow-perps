import { useAccount, useConnect, useDisconnect } from 'wagmi';

export default function WalletButton() {
  const { address, isConnected } = useAccount();
  const { connect, connectors } = useConnect();
  const { disconnect } = useDisconnect();

  if (isConnected) {
    return (
      <div className="flex items-center gap-3">
        <span className="text-sm text-gray-300">
          {address?.slice(0, 6)}...{address?.slice(-4)}
        </span>
        <button
          onClick={() => disconnect()}
          className="bg-gray-700 px-4 py-2 rounded-lg hover:bg-gray-600"
        >
          Disconnect
        </button>
      </div>
    );
  }

  const handleConnect = () => {
    if (connectors.length > 0) {
      connect({ connector: connectors[0] });
    } else {
      alert('No wallet connectors available. Please install MetaMask or another wallet.');
    }
  };

  return (
    <button
      onClick={handleConnect}
      className="bg-blue-600 px-4 py-2 rounded-lg hover:bg-blue-700"
    >
      Connect Wallet
    </button>
  );
}

